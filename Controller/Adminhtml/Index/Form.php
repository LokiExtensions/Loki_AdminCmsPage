<?php declare(strict_types=1);

namespace Loki\AdminCmsPage\Controller\Adminhtml\Index;

use Magento\Backend\App\Action;
use Magento\Backend\App\Action\Context;
use Magento\Cms\Api\PageRepositoryInterface;
use Magento\Framework\App\Action\HttpGetActionInterface;
use Magento\Framework\Controller\ResultInterface;
use Magento\Framework\Exception\NoSuchEntityException;
use Magento\Framework\View\Result\Page;

class Form extends Action implements HttpGetActionInterface
{
    public const ADMIN_RESOURCE = 'Magento_Cms::save';

    public function __construct(
        Context $context,
        private readonly PageRepositoryInterface $pageRepository,
    ) {
        parent::__construct($context);
    }

    public function execute(): ResultInterface
    {
        $title = (string)__('New Page');
        $pageId = (int)$this->getRequest()->getParam('page_id');
        if ($pageId > 0) {
            try {
                $title = (string)$this->pageRepository->getById($pageId)->getTitle();
            } catch (NoSuchEntityException) {
                $this->messageManager->addErrorMessage(__('This page no longer exists.'));
                return $this->resultRedirectFactory->create()->setPath('*/*/index');
            }
        }

        /** @var Page $resultPage */
        $resultPage = $this->resultFactory->create('page');
        $resultPage->setActiveMenu('Loki_AdminCmsPage::pages');
        $resultPage->getConfig()->getTitle()->prepend((string)__('Pages'));
        $resultPage->getConfig()->getTitle()->prepend($title);

        return $resultPage;
    }
}
