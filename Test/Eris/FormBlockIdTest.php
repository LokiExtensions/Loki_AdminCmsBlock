<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Test\Eris;

use Eris\Generators;
use Eris\TestTrait;
use Loki\AdminCmsBlock\Controller\Adminhtml\Index\Form;
use Magento\Backend\App\Action\Context;
use Magento\Backend\Model\View\Result\Redirect;
use Magento\Backend\Model\View\Result\RedirectFactory;
use Magento\Cms\Api\BlockRepositoryInterface;
use Magento\Framework\App\RequestInterface;
use Magento\Framework\Exception\NoSuchEntityException;
use Magento\Framework\Message\ManagerInterface;
use PHPUnit\Framework\TestCase;

class FormBlockIdTest extends TestCase
{
    use TestTrait;

    public function testAnyUnknownPositiveBlockIdRedirectsInsteadOfRenderingAForm(): void
    {
        $this->forAll(Generators::choose(1, 1000000000), Generators::elements('', ' ', 'abc', "' OR 1=1", '.5'))
            ->then(function (int $blockId, string $suffix): void {
                $request = $this->createMock(RequestInterface::class);
                $request->method('getParam')->willReturn($blockId . $suffix);
                $repository = $this->createMock(BlockRepositoryInterface::class);
                $repository->expects(self::once())->method('getById')->with($blockId)
                    ->willThrowException(new NoSuchEntityException());
                $redirect = $this->createMock(Redirect::class);
                $redirect->method('setPath')->willReturnSelf();
                $redirectFactory = $this->createMock(RedirectFactory::class);
                $redirectFactory->method('create')->willReturn($redirect);
                $context = $this->createMock(Context::class);
                $context->method('getRequest')->willReturn($request);
                $context->method('getResultRedirectFactory')->willReturn($redirectFactory);
                $context->method('getMessageManager')->willReturn($this->createMock(ManagerInterface::class));

                self::assertSame($redirect, (new Form($context, $repository))->execute());
            });
    }
}
