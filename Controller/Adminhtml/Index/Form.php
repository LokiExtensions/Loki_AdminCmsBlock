<?php declare(strict_types=1);

namespace Loki\AdminCmsBlock\Controller\Adminhtml\Index;

use Magento\Backend\App\Action;
use Magento\Backend\App\Action\Context;
use Magento\Cms\Api\BlockRepositoryInterface;
use Magento\Framework\App\Action\HttpGetActionInterface;
use Magento\Framework\Controller\ResultInterface;
use Magento\Framework\Exception\NoSuchEntityException;
use Magento\Framework\View\Result\Page;

class Form extends Action implements HttpGetActionInterface
{
    public const ADMIN_RESOURCE = 'Magento_Cms::block';

    public function __construct(
        Context $context,
        private readonly BlockRepositoryInterface $blockRepository,
    ) {
        parent::__construct($context);
    }

    public function execute(): ResultInterface
    {
        $title = (string)__('New Block');
        $blockId = (int)$this->getRequest()->getParam('block_id');
        if ($blockId > 0) {
            try {
                $title = (string)$this->blockRepository->getById($blockId)->getTitle();
            } catch (NoSuchEntityException) {
                $this->messageManager->addErrorMessage(__('This block no longer exists.'));
                return $this->resultRedirectFactory->create()->setPath('*/*/index');
            }
        }

        /** @var Page $resultPage */
        $resultPage = $this->resultFactory->create('page');
        $resultPage->setActiveMenu('Loki_AdminCmsBlock::blocks');
        $resultPage->getConfig()->getTitle()->prepend((string)__('Blocks'));
        $resultPage->getConfig()->getTitle()->prepend($title);

        return $resultPage;
    }
}
