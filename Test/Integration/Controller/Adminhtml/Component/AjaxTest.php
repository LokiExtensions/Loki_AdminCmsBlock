<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Test\Integration\Controller\Adminhtml\Component;

use Laminas\Http\Header\GenericHeader;
use Laminas\Http\Headers;
use Loki\Components\Util\Security\AjaxSignature;
use Magento\Cms\Api\BlockRepositoryInterface;
use Magento\Cms\Model\Block;
use Magento\Framework\Acl\Builder;
use Magento\Framework\App\Request\Http as HttpRequest;
use Magento\TestFramework\Fixture\AppArea;
use Magento\TestFramework\Fixture\AppIsolation;
use Magento\TestFramework\Fixture\DbIsolation;
use Magento\TestFramework\TestCase\AbstractBackendController;

#[AppArea('adminhtml')]
#[AppIsolation(true)]
#[DbIsolation(true)]
class AjaxTest extends AbstractBackendController
{
    private const TITLE = 'Loki ajax acl block';

    protected $uri = 'backend/loki_components/index/html';
    protected $resource = 'Loki_Components::index';
    protected $httpMethod = 'POST';

    public function testPermittedRoleReceivesBlockRows(): void
    {
        $this->createBlock();
        $this->prepareRequest('loki_cms_block.grid', 'loki_cms_block_index_index', 'index', 'index', []);
        $this->dispatch($this->uri);

        self::assertSame(200, $this->getResponse()->getHttpResponseCode());
        self::assertStringContainsString(self::TITLE, html_entity_decode((string)$this->getResponse()->getBody()));
    }

    public function testRoleWithoutBlockPermissionIsDeniedTheGrid(): void
    {
        $this->createBlock();
        $this->denyBlockPermission();
        $this->prepareRequest('loki_cms_block.grid', 'loki_cms_block_index_index', 'index', 'index', []);
        $this->dispatch($this->uri);

        self::assertSame(403, $this->getResponse()->getHttpResponseCode());
        self::assertStringNotContainsString(self::TITLE, (string)$this->getResponse()->getBody());
    }

    public function testRoleWithoutBlockPermissionIsDeniedTheForm(): void
    {
        $block = $this->createBlock();
        $this->denyBlockPermission();
        $this->prepareRequest(
            'loki_cms_block.form',
            'loki_cms_block_index_form',
            'index',
            'form',
            ['block_id' => (string)$block->getId()]
        );
        $this->dispatch($this->uri);

        self::assertSame(403, $this->getResponse()->getHttpResponseCode());
        self::assertStringNotContainsString(self::TITLE, (string)$this->getResponse()->getBody());
    }

    public function testMissingSessionReceivesNoBlockData(): void
    {
        $this->createBlock();
        $this->prepareRequest('loki_cms_block.grid', 'loki_cms_block_index_index', 'index', 'index', []);
        $this->_auth->logout();
        $this->dispatch($this->uri);

        self::assertNotSame(200, $this->getResponse()->getHttpResponseCode());
        self::assertStringNotContainsString(self::TITLE, (string)$this->getResponse()->getBody());
    }

    private function createBlock(): Block
    {
        $block = $this->_objectManager->create(Block::class);
        $block->setData([
            'title' => self::TITLE,
            'identifier' => 'loki-ajax-acl-' . bin2hex(random_bytes(6)),
            'content' => '<p>Ajax ACL content</p>',
            'is_active' => 1,
            'stores' => [0],
        ]);
        $this->_objectManager->get(BlockRepositoryInterface::class)->save($block);

        return $block;
    }

    private function denyBlockPermission(): void
    {
        $this->_objectManager->get(Builder::class)->getAcl()
            ->deny($this->_auth->getUser()->getRoles(), 'Magento_Cms::block');
    }

    private function prepareRequest(
        string $blockName,
        string $handle,
        string $controller,
        string $action,
        array $params
    ): void {
        $request = [
            'route_name' => 'loki_cms_block',
            'module_name' => 'loki_cms_block',
            'controller_module' => 'Loki_AdminCmsBlock',
            'controller_name' => $controller,
            'action_name' => $action,
            'params' => $params,
        ];
        $payload = [
            'targets' => [$blockName],
            'handles' => [$handle],
            'pageHandles' => [],
            'updates' => [['blockName' => $blockName, 'update' => null]],
            'request' => $request,
        ];
        $payload['signature'] = $this->_objectManager->get(AjaxSignature::class)->sign([
            'handles' => $payload['handles'],
            'pageHandles' => $payload['pageHandles'],
            'request' => $request,
        ]);

        $headers = new Headers();
        $headers->addHeader(GenericHeader::fromString('X-Alpine-Request: 1'));

        /** @var HttpRequest $httpRequest */
        $httpRequest = $this->getRequest();
        $httpRequest->setHeaders($headers);
        $httpRequest->setMethod($this->httpMethod);
        $httpRequest->setContent((string)json_encode($payload));
    }
}
